import {createTheme} from '@mui/material/styles'

const schemes={
 light:{primary:{main:'#4F46E5',contrastText:'#fff'},background:{default:'#F5F7FB',paper:'#fff'},text:{primary:'#152039',secondary:'#475569'},divider:'#DFE5EE',success:{main:'#13723B'},warning:{main:'#92400E'},error:{main:'#B91C1C'}},
 dark:{primary:{main:'#6366F1',contrastText:'#fff'},background:{default:'#0C1220',paper:'#161F31'},text:{primary:'#F8FAFC',secondary:'#B6C3D7'},divider:'#334155',success:{main:'#6EE7AC'},warning:{main:'#FCD34D'},error:{main:'#FDA4AF'}}
}
export function appTheme(mode,reduced){
 const dark=mode==='dark',accent=dark?'#B8BEFF':'#4338CA', ring='3px solid '+accent
 const duration=reduced?0:150
 return createTheme({
 palette:{mode,...schemes[mode],accent:{main:accent}},spacing:8,shape:{borderRadius:12},
 typography:{fontFamily:'Inter, sans-serif',body1:{fontSize:'1rem',lineHeight:1.6},body2:{lineHeight:1.55},button:{fontWeight:600,textTransform:'none'},subtitle1:{fontWeight:700},h6:{fontWeight:700}},
 transitions:{duration:Object.fromEntries(['shortest','shorter','short','standard','complex','enteringScreen','leavingScreen'].map(k=>[k,duration]))},
 components:{
 MuiCssBaseline:{styleOverrides:{'a':{color:'inherit',textDecoration:'none'},'button:focus-visible,a:focus-visible,[tabindex]:focus-visible,.Mui-focusVisible':{outline:ring,outlineOffset:-3},'@media(prefers-reduced-motion:reduce)':{'*,*::before,*::after':{animation:'none!important',transition:'none!important',scrollBehavior:'auto!important'}}}},
 MuiPaper:{styleOverrides:{root:{backgroundImage:'none',border:'1px solid '+schemes[mode].divider,boxShadow:'0 2px 5px #0f172a08',backgroundColor:schemes[mode].background.paper}}},
 MuiButtonBase:{defaultProps:{disableRipple:true}},
 MuiButton:{defaultProps:{disableElevation:true},styleOverrides:{root:{minHeight:40,minWidth:40,textTransform:'none'},textPrimary:{color:accent},outlinedPrimary:{color:accent},containedPrimary:{backgroundColor:'#4F46E5','&:hover':{backgroundColor:'#4338CA'}}}},
 MuiIconButton:{styleOverrides:{root:{minWidth:40,minHeight:40},colorPrimary:{color:accent}}},
 MuiTextField:{defaultProps:{size:'small',variant:'outlined',fullWidth:true}},
 MuiOutlinedInput:{styleOverrides:{root:{minHeight:44,'&.Mui-focused':{boxShadow:'0 0 0 3px '+(dark?'#444678':'#E0E7FF')},'&.Mui-focused .MuiOutlinedInput-notchedOutline':{borderColor:accent}}}},
 MuiInputLabel:{styleOverrides:{root:{'&.Mui-focused':{color:accent}}}},
 MuiMenu:{defaultProps:{transitionDuration:duration},styleOverrides:{paper:{minWidth:180,boxShadow:'0 10px 30px #0002'}}},
 MuiMenuItem:{styleOverrides:{root:{minHeight:44,gap:10}}},
 MuiDialog:{defaultProps:{fullWidth:true,maxWidth:'sm',transitionDuration:duration},styleOverrides:{paper:{margin:16,width:'calc(100% - 32px)'}}},
 MuiDialogActions:{styleOverrides:{root:{padding:16}}},
 MuiTooltip:{defaultProps:{arrow:true,enterDelay:300},styleOverrides:{tooltip:{fontSize:13,backgroundColor:dark?'#E2E8F0':'#1E293B',color:dark?'#0F172A':'#fff'}}},
 MuiTabs:{styleOverrides:{indicator:{height:3,transitionDuration:duration+'ms'}}},
 MuiTab:{styleOverrides:{root:{minWidth:64,textTransform:'none','&.Mui-selected':{color:accent}}}},
 MuiBottomNavigationAction:{styleOverrides:{root:{minWidth:44,'&.Mui-selected':{color:accent}}}},
 MuiSkeleton:{defaultProps:{animation:false,variant:'rounded'}},
 MuiPopover:{defaultProps:{transitionDuration:duration}},
 MuiCollapse:{defaultProps:{timeout:duration}},
 MuiBackdrop:{styleOverrides:{root:{backgroundColor:'#05091699'},invisible:{backgroundColor:'transparent'}}}
 }
 })
}
